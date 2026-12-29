// The later games of the flat: models, pictures and sounds, one file for each, in the order of rules.js.
import {bunkParts,bunkIcons,bunkGaps,bunkRecipes} from './bunk-parts.js';
import {lessonsParts,lessonsIcons,lessonsGaps,lessonsRecipes} from './lessons-parts.js';
import {hallParts,hallIcons,hallGaps,hallRecipes} from './hall-parts.js';
import {blocksParts,blocksIcons,blocksGaps,blocksRecipes} from './blocks-parts.js';
import {tunesParts,tunesIcons,tunesGaps,tunesRecipes} from './tunes-parts.js';
import {speakerParts,speakerIcons,speakerGaps,speakerRecipes} from './speaker-parts.js';
import {shelfParts,shelfIcons,shelfGaps,shelfRecipes} from './shelf-parts.js';
import {cinemaParts,cinemaIcons,cinemaGaps,cinemaRecipes} from './cinema-parts.js';
import {tagParts,tagIcons,tagGaps,tagRecipes} from './tag-parts.js';
import {hideParts,hideIcons,hideGaps,hideRecipes} from './hide-parts.js';
import {stringsParts,stringsIcons,stringsGaps,stringsRecipes} from './strings-parts.js';
import {pancakesParts,pancakesIcons,pancakesGaps,pancakesRecipes} from './pancakes-parts.js';
import {denParts,denIcons,denGaps,denRecipes} from './den-parts.js';
import {spaParts,spaIcons,spaGaps,spaRecipes} from './spa-parts.js';
import {paintParts,paintIcons,paintGaps,paintRecipes} from './paint-parts.js';
export const shows=[
  ['bunk',bunkParts],
  ['lessons',lessonsParts],
  ['hall',hallParts],
  ['blocks',blocksParts],
  ['tunes',tunesParts],
  ['speaker',speakerParts],
  ['shelf',shelfParts],
  ['cinema',cinemaParts],
  ['tag',tagParts],
  ['hide',hideParts],
  ['strings',stringsParts],
  ['pancakes',pancakesParts],
  ['den',denParts],
  ['spa',spaParts],
  ['paint',paintParts]
];
export const icons=[bunkIcons,lessonsIcons,hallIcons,blocksIcons,tunesIcons,speakerIcons,shelfIcons,cinemaIcons,tagIcons,hideIcons,stringsIcons,pancakesIcons,denIcons,spaIcons,paintIcons].join('');
export const gaps=Object.assign({},bunkGaps,lessonsGaps,hallGaps,blocksGaps,tunesGaps,speakerGaps,shelfGaps,cinemaGaps,tagGaps,hideGaps,stringsGaps,pancakesGaps,denGaps,spaGaps,paintGaps);
export const recipes=kitchen=>Object.assign({},bunkRecipes(kitchen),lessonsRecipes(kitchen),hallRecipes(kitchen),blocksRecipes(kitchen),tunesRecipes(kitchen),speakerRecipes(kitchen),shelfRecipes(kitchen),cinemaRecipes(kitchen),tagRecipes(kitchen),hideRecipes(kitchen),stringsRecipes(kitchen),pancakesRecipes(kitchen),denRecipes(kitchen),spaRecipes(kitchen),paintRecipes(kitchen));
