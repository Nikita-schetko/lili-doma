// Films with a friend that belong to a game, see films.js. `more[kind](c)` sets the numbers of
// `c.f` (face and paws), `c.o` (the whole body) and calls c.near, c.face, c.pivot and c.touch
// like the films there. `long[kind]` is its length in seconds. The names are already in
// `kinds` of antics.js, because their places go over the network.
import {rolesFilms,rolesLong,rolesSaid} from './films-roles.js';
import {liliFilms,liliLong,liliSaid} from './films-lili.js';
import {girlFilms,girlLong,girlSaid} from './films-girl.js';
import {calmFilms,calmLong,calmSaid} from './films-calm.js';
import {snowFilms,snowLong,snowSaid} from './play/snow-films.js';
export const long=Object.assign({paw:3.2,treat:3.4,spin:2.6,dig:3,snug:3.6},rolesLong,liliLong,girlLong,calmLong,snowLong);
export const more=Object.assign({},rolesFilms,liliFilms,girlFilms,calmFilms,snowFilms);
// What one hears in a film: said[kind]({a,t,at}), `at(n,seconds,name,more)` is number n of this
// role at that moment, the names are the cases «antic-…» of anticShow() in antics.js. `play` is for
// any sound: at(0,.3,'play',{sound:'whine',gain:.6,burst:'stars',part:'nose'}).
export const said=Object.assign({},rolesSaid,liliSaid,girlSaid,calmSaid,snowSaid);
